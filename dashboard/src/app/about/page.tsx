import Disclaimer from "@/components/Disclaimer";

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">
        About the Model
      </h1>

      <div className="mb-6">
        <Disclaimer />
      </div>

      <div className="prose prose-slate max-w-none space-y-8">
        {/* Overview */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">
            Overview
          </h2>
          <p className="text-gray-600">
            This tool estimates tropical storm maximum sustained wind speed from
            single-band infrared satellite imagery. It is a{" "}
            <strong>research / demonstration system</strong> and must not be
            used as an operational forecast tool.
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div className="bg-gray-50 rounded-lg p-3">
              <dt className="text-xs text-gray-500 uppercase tracking-wide">
                Task
              </dt>
              <dd className="font-medium text-gray-800 mt-1">
                Wind speed regression
              </dd>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <dt className="text-xs text-gray-500 uppercase tracking-wide">
                Target unit
              </dt>
              <dd className="font-medium text-gray-800 mt-1">Knots (kt)</dd>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <dt className="text-xs text-gray-500 uppercase tracking-wide">
                Primary metric
              </dt>
              <dd className="font-medium text-gray-800 mt-1">RMSE</dd>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <dt className="text-xs text-gray-500 uppercase tracking-wide">
                Input
              </dt>
              <dd className="font-medium text-gray-800 mt-1">
                366×366 single-channel IR
              </dd>
            </div>
          </dl>
        </section>

        {/* Architecture */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">
            Architecture
          </h2>
          <h3 className="font-medium text-gray-700 mb-2">
            Baseline: ResNet-18 Single-Frame
          </h3>
          <ul className="list-disc ml-5 text-gray-600 text-sm space-y-1">
            <li>
              ImageNet-pretrained ResNet-18 backbone with modified FC head
            </li>
            <li>Single-channel input replicated to 3 channels</li>
            <li>Images resized to 224×224</li>
            <li>MSE loss, Adam optimizer, cosine LR schedule</li>
            <li>Output: single scalar (predicted wind speed in knots)</li>
          </ul>

          <h3 className="font-medium text-gray-700 mb-2 mt-4">
            Temporal: CNN+GRU Sequence Model (Conditional)
          </h3>
          <ul className="list-disc ml-5 text-gray-600 text-sm space-y-1">
            <li>Frozen ResNet-18 encoder → 512-d frame embeddings</li>
            <li>GRU with 256 hidden units processes temporal sequences</li>
            <li>Last valid hidden state → linear regression head</li>
            <li>
              Only attempted after baseline is validated and hardware permits
            </li>
          </ul>
        </section>

        {/* Intensity Bands */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">
            Intensity Bands
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 text-gray-500 font-medium">
                  Band
                </th>
                <th className="text-left py-2 text-gray-500 font-medium">
                  Range (kt)
                </th>
                <th className="text-left py-2 text-gray-500 font-medium">
                  Description
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr>
                <td className="py-2">
                  <span className="inline-block w-3 h-3 rounded-full bg-green-500 mr-2" />
                  TD
                </td>
                <td className="py-2">0 – 33</td>
                <td className="py-2 text-gray-600">Tropical Depression</td>
              </tr>
              <tr>
                <td className="py-2">
                  <span className="inline-block w-3 h-3 rounded-full bg-yellow-500 mr-2" />
                  TS
                </td>
                <td className="py-2">34 – 63</td>
                <td className="py-2 text-gray-600">Tropical Storm</td>
              </tr>
              <tr>
                <td className="py-2">
                  <span className="inline-block w-3 h-3 rounded-full bg-orange-500 mr-2" />
                  Cat1
                </td>
                <td className="py-2">64 – 82</td>
                <td className="py-2 text-gray-600">
                  Category 1 Hurricane
                </td>
              </tr>
              <tr>
                <td className="py-2">
                  <span className="inline-block w-3 h-3 rounded-full bg-red-500 mr-2" />
                  Cat2
                </td>
                <td className="py-2">83 – 95</td>
                <td className="py-2 text-gray-600">
                  Category 2 Hurricane
                </td>
              </tr>
              <tr>
                <td className="py-2">
                  <span className="inline-block w-3 h-3 rounded-full bg-red-800 mr-2" />
                  Cat3+
                </td>
                <td className="py-2">96+</td>
                <td className="py-2 text-gray-600">
                  Major Hurricane (Category 3–5)
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Data */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">
            Data Source
          </h2>
          <p className="text-gray-600 text-sm">
            Imagery from the GOES Advanced Baseline Imager (ABI) Band 13
            (infrared, ~10.3 µm), provided through the{" "}
            <a
              href="https://www.drivendata.org/competitions/72/predict-wind-speeds/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              DrivenData competition #72
            </a>
            . Approximately 70,000 training images across ~494 storms.
          </p>
        </section>

        {/* Limitations */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">
            Limitations & Caveats
          </h2>
          <ul className="list-disc ml-5 text-gray-600 text-sm space-y-2">
            <li>
              <strong>Not operational:</strong> This is a research demo and
              must not replace official NHC/JTWC forecasts.
            </li>
            <li>
              <strong>Single input modality:</strong> Uses only IR imagery —
              no microwave, scatterometer, recon, or synoptic data.
            </li>
            <li>
              <strong>Labeled data only from competition:</strong> Reference
              values are analyst estimates, not ground truth.
            </li>
            <li>
              <strong>Band thresholds are approximate:</strong> Saffir-Simpson-
              adjacent, not official categorization.
            </li>
            <li>
              <strong>No uncertainty quantification:</strong> Point estimates
              only; no confidence intervals.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

